import { Module } from "@nestjs/common";
import { AWSS3StorageService } from "./s3.service";

@Module({
	imports: [],
	providers: [AWSS3StorageService],
	exports: [AWSS3StorageService],
})
export class AWSS3StorageModule {}
