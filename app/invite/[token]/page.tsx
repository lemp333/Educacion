import InviteClientView from './InviteClientView'

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  return <InviteClientView token={token} />
}
