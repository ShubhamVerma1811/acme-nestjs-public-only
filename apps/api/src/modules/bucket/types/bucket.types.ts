import {
	GetObjectCommandOutput,
	PutObjectCommandOutput,
} from "@aws-sdk/client-s3";

// TODO:: Adapter, not S3 Return types
export interface IBucketStorageService {
	getObject(key: string): Promise<GetObjectCommandOutput>;
	putObject(
		key: string,
		body: string | Buffer,
		type: string,
	): Promise<PutObjectCommandOutput>;
	getSignedUrl(key: string, expiresIn?: number): Promise<string>;
}
