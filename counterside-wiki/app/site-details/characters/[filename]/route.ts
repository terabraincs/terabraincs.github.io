import { getCharacterDetailPageData, getCharacterRouteIds } from "@/lib/characterDetailPageData";
import { characterDetailExport, staticDetailId } from "@/lib/staticDetailExport";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getCharacterRouteIds().map(id => ({ filename: characterDetailExport(id, getCharacterDetailPageData(id)).filename }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const id = staticDetailId(filename);
  if (!id) return new Response(null, { status: 404 });
  const detail = characterDetailExport(id, getCharacterDetailPageData(id));
  if (detail.filename !== filename) return new Response(null, { status: 404 });
  return Response.json(detail.data);
}
