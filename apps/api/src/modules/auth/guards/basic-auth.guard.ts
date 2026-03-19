import {
	type CanActivate,
	type ExecutionContext,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";

// TODO:: Replace with actual auth maybe Passport
@Injectable()
export class AuthGuard implements CanActivate {
	canActivate(context: ExecutionContext): boolean {
		const request = context.switchToHttp().getRequest<Request>();
		const authHeader = request.headers.authorization;

		const path = request.route.path;

		// For PDF routes, check token in query parameter
		// TODO:: check if there are better ways to do this
		if (
			path === "/api/v1/record/:id/pdf" ||
			path === "/record/:id/pdf" ||
			path === "/api/v1/record/:id/json"
		) {
			const queryToken = request.query.access_token as string;

			if (!queryToken) {
				throw new UnauthorizedException("Access token required");
			}

			if (!checkToken(queryToken)) {
				throw new UnauthorizedException("Invalid credentials");
			}

			return true;
		}

		if (!authHeader || !authHeader.startsWith("Bearer ")) {
			throw new UnauthorizedException("Basic auth required");
		}

		const token = authHeader.split(" ")[1];

		if (!checkToken(token)) {
			throw new UnauthorizedException("Invalid credentials");
		}

		return true;
	}
}

function checkToken(token: string): boolean {
	return token === Buffer.from(process.env.TOKEN!, "base64").toString();
}
