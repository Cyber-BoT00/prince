import { McqItem } from "@/lib/gameRules";
import rawQuestions from "./questions.json";

export const QUESTIONS: McqItem[] = rawQuestions as unknown as McqItem[];