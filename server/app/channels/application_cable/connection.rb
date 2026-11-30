require "jwt"

module ApplicationCable
  class Connection < ActionCable::Connection::Base
    identified_by :current_user

    def connect
      self.current_user = find_verified_user
    end

    private

    # Signed-in users connect with a token encoding their id ("sub"). Guests
    # connect with a token encoding "guest: true"; they get current_user = nil
    # and may only subscribe to public channels (StoreChannel) — the private
    # channels reject subscriptions without a user.
    def find_verified_user
      token = token_from_request
      return reject_unauthorized_connection if token.blank?

      payload = decode_ws_token(token)
      return reject_unauthorized_connection if payload.blank?
      return nil if payload["guest"]

      User.find_by(id: payload["sub"]) || reject_unauthorized_connection
    end

    def decode_ws_token(token)
      payload, = JWT.decode(
        token,
        Rails.application.secret_key_base,
        true,
        algorithm: "HS256"
      )
      payload
    rescue JWT::ExpiredSignature, JWT::DecodeError
      nil
    end

    # The browser cannot set custom headers on WebSocket upgrades, so the SPA
    # passes the short-lived token acquired from POST /cable_token through the
    # Sec-WebSocket-Protocol subprotocol (`Bearer.<token>`), which is not
    # logged in access logs and not leaked via Referer.
    def token_from_request
      subprotocols = request.headers["Sec-WebSocket-Protocol"].to_s.split(",").map(&:strip)
      bearer = subprotocols.find { |p| p.start_with?("Bearer.") }
      bearer ? bearer.sub("Bearer.", "") : request.params[:token]
    end
  end
end
