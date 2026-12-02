import PhoneRoom from '../../../components/phone/rooms/PhoneRoom';

export const metadata = { title: 'STREAM | DEBASER' };

/** One room on the phone (SPEC-android-app.md, step 6): the desktop's own room, full screen. */
export default async function PhoneRoomPage({ params }: PageProps<'/m/room/[id]'>) {
  const { id } = await params;
  return <PhoneRoom roomId={roomIdFrom(id)} />;
}

/** A broken address (a lone %) is taken as written rather than failing the page. */
function roomIdFrom(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}
