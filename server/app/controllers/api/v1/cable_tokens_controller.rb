require "jwt"

# Emits short-lived tokens for WebSocket (ActionCable) authentication.
#
# Background: the API authenticates via an HttpOnly session cookie, but the
# browser does not send cookies cross-origin on a WebSocket upgrade. Since
# the Vite dev server (:5173) and Rails (:3000) are different origins, we
# cannot rely on the cookie alone for ActionCable. Instead the SPA fetches a
# 60-second JWT from this endpoint (which IS covered by the cookie + CORS
# with credentials) and passes it to ActionCable via the
# Sec-WebSocket-Protocol subprotocol `Bearer.<token>`.
#
# The token is signed with Rails.application.secret_key_base. Signed-in users
# get their id encoded as "sub"; guests get "guest: true". A guest token can
# only open a connection with current_user = nil, which may subscribe to public
# channels (StoreChannel) — OrderChannel and CartChannel reject subscriptions
# without a user. Short TTL limits the replay window.
class Api::V1::CableTokensController < Api::V1::ApiController
  # POST /api/v1/cable_token
  def create
    payload = current_user ? { sub: current_user.id } : { guest: true }
    payload[:exp] = (Time.now.to_i + 60)
    token = JWT.encode(payload, Rails.application.secret_key_base, "HS256")
    render_success(data: { token: token })
  end
end
