import { getEquipmentDetail, getEquipmentRouteIds } from "@/lib/equipment";
import { staticDetailFilename, staticDetailId } from "@/lib/staticDetailExport";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getEquipmentRouteIds().map(id => {
    const detail = getEquipmentDetail(id);
    if (!detail) throw new Error(`Missing equipment detail for ${id}`);
    return { filename: staticDetailFilename(id, detail) };
  });
}

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const id = staticDetailId(filename);
  const detail = id && getEquipmentDetail(id);
  if (!detail || staticDetailFilename(id, detail) !== filename) return new Response(null, { status: 404 });
  return Response.json(detail);
}
