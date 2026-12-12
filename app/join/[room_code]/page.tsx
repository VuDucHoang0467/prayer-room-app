import Prayer from "../../prayer";
export default async function Invite({
  params,
}: {
  params: Promise<{ room_code: string }>;
}) {
  return <Prayer invite={(await params).room_code.toUpperCase()} />;
}
