import Prayer from "../../prayer";
export default async function Room({
  params,
}: {
  params: Promise<{ room_code: string }>;
}) {
  return <Prayer room={(await params).room_code.toUpperCase()} />;
}
