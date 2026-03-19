import {
	GetObjectCommandOutput,
	PutObjectCommandOutput,
} from "@aws-sdk/client-s3";
import { Injectable } from "@nestjs/common";
import { IBucketStorageService } from "../types/bucket.types";

@Injectable()
export class FileSystemStorageService implements IBucketStorageService {
	getObject(key: string): Promise<GetObjectCommandOutput> {
		console.log("getObject", key);
		throw new Error("NOT IMPLEMENTED");
	}
	putObject(
		key: string,
		body: string | Buffer,
		type: string,
	): Promise<PutObjectCommandOutput> {
		console.log("putObject", key);
		throw new Error("NOT IMPLEMENTED");
	}
	getSignedUrl(key: string, expiresIn?: number): Promise<string> {
		console.log("getSignedUrl", key);
		throw new Error("NOT IMPLEMENTED");
	}
}
