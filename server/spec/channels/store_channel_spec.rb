require "rails_helper"

RSpec.describe StoreChannel, type: :channel do
  it "allows guests to subscribe" do
    stub_connection current_user: nil
    subscribe

    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_from("store_channel")
  end

  it "allows signed-in users to subscribe" do
    stub_connection current_user: create(:user)
    subscribe

    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_from("store_channel")
  end
end
