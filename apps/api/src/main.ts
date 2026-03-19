import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
	const app = await NestFactory.create(AppModule);
	app.enableCors({
		origin: (origin, callback) => {
			if (
				!origin ||
				origin.match(/^http:\/\/localhost:\d+$/) ||
				origin === "https://acma.vercel.app"
			) {
				callback(null, true);
			} else {
				callback(new Error("Not allowed by CORS"));
			}
		},
		credentials: true,
		methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
	});
	app.setGlobalPrefix("api/v1");
	await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
