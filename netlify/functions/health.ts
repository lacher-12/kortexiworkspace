export default async function handler(): Promise<Response> {
  return Response.json({ status: 'ok', platform: 'netlify' });
}
