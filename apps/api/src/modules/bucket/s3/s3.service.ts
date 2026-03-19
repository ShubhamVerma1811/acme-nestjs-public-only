import { extname } from "node:path";
import {
	GetObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { IBucketStorageService } from "src/bucket/types/bucket.types";

export function getContentType(filePath: string): string {
	const ext = extname(filePath).toLowerCase();
	const contentTypes: Record<string, string> = {
		".pdf": "application/pdf",
		".json": "application/json",
		".tex": "application/x-tex",
		".log": "text/plain",
		".txt": "text/plain",
		".md": "text/markdown",
		".html": "text/html",
		".css": "text/css",
		".js": "application/javascript",
		".ts": "application/typescript",
		".png": "image/png",
		".jpg": "image/jpeg",
		".jpeg": "image/jpeg",
		".gif": "image/gif",
		".svg": "image/svg+xml",
		".zip": "application/zip",
	};
	return contentTypes[ext] || "application/octet-stream";
}

@Injectable()
export class AWSS3StorageService implements IBucketStorageService {
	private readonly s3Client: S3Client;
	private readonly bucket: string;

	constructor(private readonly configService: ConfigService) {
		this.s3Client = new S3Client({
			region: this.configService.getOrThrow<string>("aws.s3.region"),
			credentials: {
				accessKeyId:
					this.configService.getOrThrow<string>("aws.s3.accessKeyId"),
				secretAccessKey: this.configService.getOrThrow<string>(
					"aws.s3.secretAccessKey",
				),
			},
		});

		this.bucket = this.configService.getOrThrow<string>("aws.s3.bucket");
	}

	getObject(key: string) {
		const command = new GetObjectCommand({
			Bucket: this.bucket,
			Key: key,
		});
		return this.s3Client.send(command);
	}

	putObject(key: string, body: string | Buffer, type: string) {
		const command = new PutObjectCommand({
			Bucket: this.bucket,
			Key: key,
			Body: body,
			ContentType: type,
		});
		return this.s3Client.send(command);
	}

	async getSignedUrl(key: string, expiresIn: number = 5 * 60) {
		const command = new GetObjectCommand({
			Bucket: this.bucket,
			Key: key,
		});
		return getSignedUrl(this.s3Client, command, { expiresIn });
	}
}
