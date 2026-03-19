import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { FileSystemStorageModule } from "../bucket/fs/fs.module";
import { FileSystemStorageService } from "../bucket/fs/fs.service";
import { AWSS3StorageModule } from "../bucket/s3/s3.module";
import { AWSS3StorageService } from "../bucket/s3/s3.service";

import { LatexModule } from "../latex/latex.module";
import { RecordController } from "./record.controller";
import { RecordRepository } from "./record.repository";
import { RecordService } from "./record.service";

@Module({
	imports: [
		ConfigModule,
		AWSS3StorageModule,
		FileSystemStorageModule,
		LatexModule,
	],
	controllers: [RecordController],
	providers: [
		RecordRepository,
		RecordService,
		{
			provide: "IBucketStorageService",
			useFactory: (configService: ConfigService) => {
				console.log(configService.get<string>("NODE_ENV"));
				const __DEV__ = process.env.NODE_ENV === "development";
				return __DEV__
					? new FileSystemStorageService()
					: new AWSS3StorageService(configService);
			},
			inject: [ConfigService],
		},
	],
})
export class RecordModule {}
