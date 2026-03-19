import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OpenRouter } from "@openrouter/sdk";
import { HookContext } from "@openrouter/sdk/hooks/types.js";
import { RequestInput } from "@openrouter/sdk/lib/http.js";

@Injectable()
export class OpenRouterService implements OnModuleInit {
	private readonly logger = new Logger(OpenRouterService.name);
	private _client: OpenRouter;

	constructor(private readonly config: ConfigService) {}

	onModuleInit() {
		const apiKey = this.config.getOrThrow<string>("OPENROUTER_API_KEY");

		this._client = new OpenRouter({
			apiKey,
			hooks: [
				{
					beforeCreateRequest: (hookCtx: HookContext, input: RequestInput) => {
						this.logger.log(
							`[OpenRouter] Before create request: ${hookCtx.operationID}`,
						);
						this.logger.debug(
							`[OpenRouter] Input: ${JSON.stringify(input).substring(0, 200)}`,
						);
						return input;
					},
				},
				{
					beforeRequest: (hookCtx: HookContext, request: Request) => {
						this.logger.log(
							`[OpenRouter] Before request: ${request.method} ${request.url}`,
						);
						return request;
					},
				},
				{
					afterSuccess: (hookCtx: HookContext, response: Response) => {
						this.logger.log(
							`[OpenRouter] After success: ${response.status} ${response.statusText}`,
						);
						return response;
					},
				},
				{
					afterError: (
						hookCtx: HookContext,
						response: Response | null,
						error: unknown,
					) => {
						this.logger.error(
							`[OpenRouter] After error: ${error instanceof Error ? error.message : String(error)}`,
						);
						return { response, error };
					},
				},
			],
		});
	}

	get client(): OpenRouter {
		return this._client;
	}
}
