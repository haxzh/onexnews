import ArticleEditor from "@/components/admin/article-editor";
import ArticleRevisionHistory from "@/components/admin/article-revision-history";
import { getDb } from "@/lib/db";
import { ObjectId } from "mongodb";
import { notFound } from "next/navigation";
export const instant = false;
export default async function EditArticlePage({params}:{params:Promise<{id:string}>}){const {id}=await params;if(!ObjectId.isValid(id))notFound();const db=await getDb();const a=await db.collection("articles").findOne({_id:new ObjectId(id)});if(!a)notFound();return <><ArticleEditor initial={{_id:a._id.toString(),title:a.title,slug:a.slug,excerpt:a.excerpt||"",content:a.content,category:a.category,categories:Array.isArray(a.categories)?a.categories:[a.category],coverImage:a.coverImage||"",author:a.author,tags:a.tags||[],status:a.status,featured:!!a.featured,seoTitle:a.seoTitle||"",seoDescription:a.seoDescription||""}}/><div className="mx-auto mt-6 max-w-7xl"><ArticleRevisionHistory articleId={a._id.toString()}/></div></>}
