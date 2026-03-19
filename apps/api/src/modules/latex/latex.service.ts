import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Injectable } from "@nestjs/common";

@Injectable()
export class LatexService {
	async compile(outputDir: string): Promise<number> {
		try {
			execSync("lualatex --interaction=nonstopmode file.tex", {
				cwd: outputDir,
				stdio: "pipe",
			});

			const pdfPath = join(outputDir, "file.pdf");
			if (existsSync(pdfPath)) {
				return 1;
			}
			return 0;
		} catch (e) {
			const logPath = join(outputDir, "file.log");
			if (existsSync(logPath)) {
				const logContent = readFileSync(logPath, "utf-8");
			}
			return 0;
		}
	}
}
