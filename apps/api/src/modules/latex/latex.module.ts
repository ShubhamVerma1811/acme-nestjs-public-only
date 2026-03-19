import { Module } from "@nestjs/common";
import { LatexService } from "./latex.service";

@Module({
	providers: [LatexService],
})
export class LatexModule {}
