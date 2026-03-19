import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AuthModule } from "./auth/auth.module";
import { AWSS3StorageModule } from "./modules/bucket/s3/s3.module";
import { loadConfig } from "./config/app";
import { OpenRouterModule } from "./modules/openrouter/openrouter.module";
import { PrismaModule } from "./modules/prisma/prisma.module";
import { RecordModule } from "./modules/record/record.module";

@Module({
	imports: [
		ConfigModule.forRoot({
			envFilePath: ".env",
			isGlobal: true,
			load: [loadConfig],
		}),
		PrismaModule,
		OpenRouterModule,
		RecordModule,
		AuthModule,
		AWSS3StorageModule,
	],
	controllers: [AppController],
	providers: [],
})
export class AppModule {}
