import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";

@Injectable()
export class RecordRepository {
	constructor(private readonly prisma: PrismaService) {}

	async getRecordById(id: string) {
		const record = await this.prisma.recordGeneration.findUnique({
			where: { id },
		});

		if (!record) {
			return { success: false, error: "Record not found" };
		}

		return { success: true, data: record };
	}

	async getAll() {
		const records = await this.prisma.recordGeneration.findMany({
			select: {
				id: true,
				company: true,
				record_link: true,
				model: true,
				status: true,
				step: true,
				created_at: true,
				updated_at: true,
				error_message: true,
				desc_analysis: true,
				retry_count: true,
				pdf_path: true,
			},
			orderBy: { created_at: "desc" },
		});
		return { success: true, data: records };
	}

	async create(data: {
		company?: string;
		record_link?: string | null;
		model: string;
		desc_raw: string;
	}) {
		const record = await this.prisma.recordGeneration.create({
			data: {
				company: "Pending",
				record_link: null,
				desc_analysis: {},
				status: "in_progress",
				step: "pending",
				...data,
			},
		});
		return { success: true, data: record };
	}

	async update(
		id: string,
		data: {
			step?: string;
			status?: string;
			desc_analysis?: object;
			description_json?: object;
			description_analysis?: string;
			company?: string;
			pdf_bytes?: Buffer;
			pdf_path?: string;
			error_message?: string | null;
			retry_count?: number;
		},
	) {
		const record = await this.prisma.recordGeneration.update({
			where: { id },
			data: data as unknown as object,
		});
		return { success: true, data: record };
	}
}
