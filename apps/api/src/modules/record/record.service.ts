import {
	cpSync,
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
	Inject,
	Injectable,
	InternalServerErrorException,
	Logger,
	NotFoundException,
} from "@nestjs/common";
import { OpenRouter } from "@openrouter/sdk";
import masterData from "../../assets/data/master.json";
import { escapeLatex } from "../../lib/latex/index";
import { getContentType } from "../bucket/s3/s3.service";
import type { IBucketStorageService } from "../bucket/types/bucket.types";
import { LatexService } from "../latex/latex.service";
import { OpenRouterService } from "../openrouter/openrouter.service";
import {
	DESC_ANALYSIS_SYSTEM_PROMPT,
	RECORD_WITH_SUGGESTIONS_SYSTEM_PROMPT_TEMPLATE,
} from "./prompts/record.prompts";
import { RecordRepository } from "./record.repository";
import {
	DESC_ANALYSIS_JSON_SCHEMA,
	GENERATED_RECORD_JSON_SCHEMA,
	descAnalysisSchema,
} from "./schemas/record.schema";
import type {
	DescAnalysis,
	GeneratedRecord,
	MasterData,
	Suggestion,
} from "./types/record.types";

const DEFAULT_MODEL = "openai/gpt-oss-20b:nitro";
const GENERATED_DIR = join("generated");

export type RecordStep =
	| "pending"
	| "DESC_analysis"
	| "DESC_analysis_done"
	| "suggestions_generation"
	| "suggestions_done"
	| "user_review"
	| "record_generation"
	| "record_generation_done"
	| "pdf_generation"
	| "done"
	| "failed";

@Injectable()
export class RecordService {
	private client: OpenRouter;

	constructor(
		private readonly openRouter: OpenRouterService,
		private readonly recordRepository: RecordRepository,

		@Inject("IBucketStorageService")
		private readonly bucketStorageService: IBucketStorageService,

		private readonly latexService: LatexService,
	) {
		this.client = this.openRouter.client;
	}

	private getOutputDir(descAnalysis: DescAnalysis): string {
		const company = (descAnalysis.basic_info?.company_name || "unknown-company")
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-");
		const role = (descAnalysis.basic_info?.title || "unknown-role")
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replaceAll("-", "_");
		const timestamp = new Date()
			.toISOString()
			.replace(/[:.]/g, "-")
			.slice(0, 19);
		return join(GENERATED_DIR, company, `${role}-${timestamp}`);
	}

	private async saveRecordData(
		outputDir: string,
		record: GeneratedRecord,
		descAnalysis: DescAnalysis,
	): Promise<string> {
		if (!existsSync(GENERATED_DIR)) {
			mkdirSync(GENERATED_DIR, { recursive: true });
		}

		if (!existsSync(outputDir)) {
			mkdirSync(outputDir, { recursive: true });
		}

		const dataJSON = {};

		const jsonPath = join(outputDir, "data.json");
		writeFileSync(jsonPath, JSON.stringify(dataJSON, null, 2), "utf-8");

		const descAnalysisPath = join(outputDir, "desc-analysis.json");
		writeFileSync(
			descAnalysisPath,
			JSON.stringify(descAnalysis, null, 2),
			"utf-8",
		);

		const templateSrc = join(
			process.cwd(),
			"src",
			"data",
			"templates",
			"record.tex",
		);
		const templateDst = join(outputDir, "record.tex");

		if (existsSync(templateSrc)) {
			cpSync(templateSrc, templateDst);
		}

		const dataJsonPath = join(outputDir, "generated-record.json");
		writeFileSync(dataJsonPath, JSON.stringify(record, null, 2), "utf-8");

		await this.latexService.compile(outputDir);
		console.log(outputDir);

		const relativeOutputDir = outputDir.replace(process.cwd() + "/", "");
		const files = readdirSync(outputDir);
		for (const file of files) {
			const filePath = join(outputDir, file);
			const s3Key = join(relativeOutputDir, file);
			const contentType = getContentType(file);

			// TODO:: storage service handling this.
			await this.bucketStorageService.putObject(
				s3Key.replaceAll("\\", "/"),
				readFileSync(filePath),
				contentType,
			);
		}

		// REMOVING SYSTEM FILES
		rmSync(outputDir, { recursive: true, force: true });

		return join(relativeOutputDir, "record.pdf").replaceAll("\\", "/");
	}

	private async analyzedesc(
		descText: string,
		model: string,
	) {
		const systemPrompt = DESC_ANALYSIS_SYSTEM_PROMPT;

		try {
			const response = await this.client.chat.send({
				chatGenerationParams: {
					model: model,
					temperature: 0.1,
					responseFormat: {
						type: "json_schema",
						jsonSchema: DESC_ANALYSIS_JSON_SCHEMA,
					},

					messages: [
						{
							role: "system",
							content: systemPrompt,
						},
						{
							role: "user",
							content: descText,
						},
					],
				},
			});

			const content = response.choices[0]?.message?.content;

			if (!content || typeof content !== "string") {
				throw new InternalServerErrorException(
					"Empty response from desc analysis",
				);
			}

			const parsed = descAnalysisSchema.safeParse(JSON.parse(content));
			if (!parsed.success) {
				throw new InternalServerErrorException(
					"desc analysis returned invalid structure",
				);
			}

			return parsed.data;
		} catch (e) {
			throw e;
		}
	}

	// ANALYZED: Lines 219-238 - generate function
	// - descText: raw job description text from user
	// - desc_raw: stored in database as raw input
	async generate(descText: string, model?: string, record?: string) {
		const modelToUse = model || DEFAULT_MODEL;

		const result = await this.recordRepository.create({
			model: modelToUse,
			desc_raw: descText, // ANALYZED: stores raw job description
		});

		if (!result.success) {
			throw new InternalServerErrorException("Failed to create record", {
				cause: result.data.error_message,
			});
		}

		const data = result.data;

		// TODO:: error handling
		this.processInBackground(data.id, descText, modelToUse).catch((err) => {});

		return { id: data.id };
	}

	private async processInBackground(
		id: string,
		descText: string,
		model?: string,
	) {
		const modelToUse = model || DEFAULT_MODEL;

		try {
			const result = await this.recordRepository.getRecordById(id);

			if (!result.success) {
				throw new Error("Record not found", {
					cause: result.data?.error_message,
				});
			}

			if (!result.data) {
				throw new Error("Record not found");
			}

			this.analyzedesc(descText, modelToUse).then((descAnalysis) => {
				this.generateRecordWithSuggestions(descAnalysis, modelToUse).then(
					({ record, suggestions }) => {
						this.recordRepository.update(id, {
							step: "suggestions_done",
						});
					},
				);
			});
		} catch (e) {
			const errorMessage = e instanceof Error ? e.message : String(e);
			await this.recordRepository.update(id, {
				status: "failed",
				error_message: errorMessage,
			});
		}
	}

	async getAll() {
		const result = await this.recordRepository.getAll();
		return { success: true, data: result.data };
	}

	async getById(id: string) {
		return this.recordRepository.getRecordById(id);
	}

	async getSuggestions(id: string) {
		const result = await this.recordRepository.getRecordById(id);

		if (!result.success) {
			throw new NotFoundException("Record not found", {
				cause: result.data?.error_message,
			});
		}

		if (!result.data) {
			throw new NotFoundException("Record not found");
		}

		const record = result.data;

		if (!record.suggestions_json) {
			throw new NotFoundException("Suggestions not available yet");
		}

		return { success: true, data: record.suggestions_json };
	}

	async generateWithCustomizations(id: string, customizations: Suggestion) {
		const result = await this.recordRepository.getRecordById(id);

		if (!result.success) {
			throw new NotFoundException("Record not found");
		}

		if (!result.data) {
			throw new NotFoundException("Record not found");
		}

		const record = result.data;
		const descAnalysis = record.DESC_analysis as unknown as DescAnalysis;
		const experienceJson = record.data_json as unknown as GeneratedRecord;

		if (!experienceJson) {
			throw new InternalServerErrorException("Record data not found");
		}

		await this.recordRepository.update(id, {
			step: "pdf_generation",
		});

		try {
			const outputDir = this.getOutputDir(descAnalysis);
			const pdfS3Key = await this.saveRecordData(
				outputDir,
				experienceJson,
				descAnalysis,
			);

			await this.recordRepository.update(id, {
				pdf_path: pdfS3Key,
				step: "done",
				status: "done",
			});

			return { id, status: "done" };
		} catch (e) {
			const errorMessage = e instanceof Error ? e.message : String(e);

			await this.recordRepository.update(id, {
				status: "failed",
				error_message: errorMessage,
			});

			throw e;
		}
	}

	async getPdfUrl(id: string) {
		const result = await this.recordRepository.getRecordById(id);

		if (!result.success) {
			throw new NotFoundException("Record not found", {
				cause: result.data?.error_message,
			});
		}

		if (!result.data) {
			throw new NotFoundException("Record not found");
		}

		const record = result.data;

		if (!record.pdf_path) {
			throw new NotFoundException("PDF not available for this record");
		}

		const signedUrl = await this.bucketStorageService.getSignedUrl(
			record.pdf_path,
			300,
		);
		return { url: signedUrl };
	}

	async getJSONUrl(id: string) {
		const result = await this.recordRepository.getRecordById(id);

		if (!result.success) {
			throw new NotFoundException("Record not found", {
				cause: result.data?.error_message,
			});
		}

		if (!result.data) {
			throw new NotFoundException("Record not found");
		}

		const record = result.data;

		if (!record.pdf_path) {
			throw new NotFoundException("data JSON not available for this record");
		}

		const signedUrl = await this.bucketStorageService.getSignedUrl(
			record.pdf_path.replace("record.pdf", "data.json"),
			300,
		);
		return { url: signedUrl };
	}

	test(key: string) {
		this.bucketStorageService.getObject(key);
	}
}
