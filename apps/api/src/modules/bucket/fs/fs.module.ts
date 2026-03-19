import { Module } from "@nestjs/common";
import { FileSystemStorageService } from "./fs.service";

@Module({
	providers: [FileSystemStorageService],
	exports: [FileSystemStorageService],
})
export class FileSystemStorageModule {}
