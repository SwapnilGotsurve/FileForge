import type { Metadata } from "next";
import { AIFileAssistant } from "@/components/ai-file-assistant";

export const metadata: Metadata = {
  title: "AI File Assistant",
  description: "Give a file and an instruction to Google Gemini. Get a useful answer and download it as a PDF.",
};

export default function AIFileAssistantPage() {
  return <AIFileAssistant />;
}
