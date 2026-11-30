require "rails_helper"

RSpec.describe OrderChannel, type: :channel do
  it "rejects guests" do
    stub_connection current_user: nil
    subscribe

    expect(subscription).to be_rejected
  end

  it "streams the signed-in user's orders" do
    user = create(:user)
    stub_connection current_user: user
    subscribe

    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_from("order_channel_#{user.id}")
  end
end
