import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { concepts } from "@/modules/curriculum/data";
import { FOUNDATION_LESSONS, FoundationExtraLesson } from "../foundation-extra";

export const dynamicParams = true;
export function generateStaticParams(){return Object.keys(FOUNDATION_LESSONS).map((concept)=>({concept}));}
export async function generateMetadata({params}:{params:Promise<{concept:string}>}):Promise<Metadata>{const {concept}=await params;const item=FOUNDATION_LESSONS[concept as keyof typeof FOUNDATION_LESSONS];return item?{title:item.title}:{};}
export default async function FoundationConceptPage({params}:{params:Promise<{concept:string}>}){const {concept}=await params;const item=FOUNDATION_LESSONS[concept as keyof typeof FOUNDATION_LESSONS];if(!item||!concepts.some((entry)=>entry.id===concept))notFound();return <FoundationExtraLesson conceptId={concept as keyof typeof FOUNDATION_LESSONS} config={item}/>;}
