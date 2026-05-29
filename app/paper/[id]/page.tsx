import PaperView from "@/components/PaperView";

export default function Page({ params }: { params: { id: string } }) {
  return <PaperView id={params.id} />;
}
