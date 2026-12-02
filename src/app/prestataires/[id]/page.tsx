import { ProviderDetails } from "./ProviderDetails";

export default async function Page({ params }: PageProps<"/prestataires/[id]">) {
  const { id } = await params;
  return <ProviderDetails id={id} />;
}
