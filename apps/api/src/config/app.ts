import { ConfigService } from "@nestjs/config";

export function loadConfig() {
	return {
		aws: {
			s3: {
				bucket: getEnv("AWS_S3_BUCKET"),
				region: getEnv("AWS_S3_REGION"),
				accessKeyId: getEnv("AWS_S3_ACCESS_KEY_ID"),
				secretAccessKey: getEnv("AWS_S3_SECRET_ACCESS_KEY"),
			},
		},
	};
}

function getEnv(key: string) {
	return process.env[key];
}
