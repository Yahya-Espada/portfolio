import { Onest, Unbounded } from "next/font/google";

const display = Unbounded({ subsets: ["latin"], weight: "variable", variable: "--display" });
const text = Onest({ subsets: ["latin"], weight: "variable", variable: "--text" });
export const fonts = `${display.variable} ${text.variable}`;
