import { jsonResponse, reconcileUserWallets } from '../../../shared/d1.js';

export async function onRequestPost({ env, data }) {
  const userId = data.user.id;
  const result = await reconcileUserWallets(env.DB, userId, {
    forceUpdateTimestamp: true,
  });
  return jsonResponse(result);
}
