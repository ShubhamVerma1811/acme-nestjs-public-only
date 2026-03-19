import { z } from "zod";


export const descAnalysisSchema = z.object({
	basic_info: z.object({
		title: z.string(),
		location: z.string(),
		company_name: z.string(),
		age: z.number(),
	}),
});

export type descAnalysis = z.infer<typeof descAnalysisSchema>;


export const generatedRecordSchema = z.object({
	experiences: z.array(
		z.object({
			title: z.string(),
			company: z.string(),
			date: z.string(),
			location: z.string(),
			items: z.array(z.string()),
		}),
	),
});


export const DESC_ANALYSIS_JSON_SCHEMA = {
	name: "desc_analysis",
	strict: true,
	schema: {
		type: "object",
		properties: {
			basic_info: {
				type: "object",
				properties: {
					title: { type: "string" },
					location: { type: "string" },
					company_name: { type: "string" },
				},
				required: ["title", "location", "company_name"],
				additionalProperties: false,
			},
			required: ["title", "location", "company_name"],
			additionalProperties: false,
		},
	},
	required: ["basic_info"],
	additionalProperties: false,
};


export const GENERATED_RECORD_JSON_SCHEMA = {
	name: "generated_record",
	strict: true,
	schema: {
		type: "object",
		properties: {
			experiences: {
				type: "array",
				items: {
					type: "object",
					properties: {
						title: { type: "string" },
						company: { type: "string" },
						date: { type: "string" },
						location: { type: "string" },
						items: { type: "array", items: { type: "string" } },
					},
					required: ["title", "company", "date", "location", "items"],
					additionalProperties: false,
				},
			},
			education: {
				type: "array",
				items: {
					type: "object",
					properties: {
						title: { type: "string" },
						date: { type: "string" },
						school: { type: "string" },
						location: { type: "string" },
					},
					required: ["title", "date", "school", "location"],
					additionalProperties: false,
				},
			},
		},
		required: ["experiences", "education"],
		additionalProperties: false,
	},
};
