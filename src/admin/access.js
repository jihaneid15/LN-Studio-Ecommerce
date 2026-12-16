// Validate the session with Auth first. Never authorize from stored claims or user metadata.
export async function verifyAdmin(client) {
  const { data, error } = await client.auth.getUser();
  if (error || !data?.user?.id) throw new Error('Session verification failed');
  const user = data.user;
  if (user.is_anonymous || !user.email) return null;
  const membership = await client.from('admin_users')
    .select('user_id').eq('user_id', user.id).maybeSingle();
  if (membership.error) throw new Error('Membership verification failed');
  return membership.data?.user_id === user.id ? user.email : null;
}
