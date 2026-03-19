import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class RecordGenerationDto {
	@IsString({
		message: "Record Description must be a string",
	})
	@IsNotEmpty({
		message: "Record Description must not be empty",
	})
	desc: string;

	@IsString()
	@IsOptional()
	model?: string;

	@IsString()
	@IsOptional()
	RecordLink?: string;
}
