import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpException,
	HttpStatus,
	Logger,
	Param,
	ParseUUIDPipe,
	Post,
	Query,
	Res,
	UseGuards,
	ValidationPipe,
} from "@nestjs/common";
import type { Response } from "express";
import { AuthGuard } from "../auth/guards/basic-auth.guard";
import { RecordGenerationDto } from "./dto/record.dto";
import { RecordService } from "./record.service";

@Controller("record")
@UseGuards(AuthGuard)
export class RecordController {
	private readonly logger = new Logger(RecordController.name);

	constructor(private readonly recordService: RecordService) {
		this.logger.log(`${RecordController.name} initialized`);
	}

	@Post("generate")
	@HttpCode(HttpStatus.OK)
	async generate(@Body(ValidationPipe) recordDto: RecordGenerationDto) {
		try {
			this.logger.log("Received POST /record/generate");

			const result = await this.recordService.generate(
				recordDto.desc,
				recordDto.model,
				recordDto.recordLink,
			);
			return { success: true, data: result };
		} catch (e) {
			this.logger.error(`Error generating record: ${e.message}`, e.stack);
			throw new HttpException(
				{
					status: HttpStatus.INTERNAL_SERVER_ERROR,
					message: e.message,
				},
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}
	}

	@Get()
	async getAll() {
		return this.recordService.getAll();
	}

	@Get(":id")
	async getById(@Param("id", ParseUUIDPipe) id: string) {
		return this.recordService.getById(id);
	}

	@Get(":id/pdf")
	async getSignedPDFUrl(
		@Param("id", ParseUUIDPipe) id: string,
		@Res() res: Response,
	) {
		const result = await this.recordService.getPdfUrl(id);
		return res.redirect(result.url);
	}
}
