class OrderChannel < ApplicationCable::Channel
  # Orders are private to the signed-in user; guests (current_user = nil) are
  # rejected by the server so they never receive someone else's events.
  def subscribed
    return reject if current_user.nil?

    stream_from "order_channel_#{current_user.id}"
  end
end
