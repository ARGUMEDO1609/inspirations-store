require 'rails_helper'

RSpec.describe 'API V1 Cable Tokens', type: :request do
  let(:user) { create(:user, password: 'password123', password_confirmation: 'password123') }

  def decode_token(body)
    token = JSON.parse(body).dig('data', 'token')
    JWT.decode(token, Rails.application.secret_key_base, true, algorithm: 'HS256').first
  end

  context 'when the user is signed in' do
    it 'issues a token encoding the user id' do
      post '/api/v1/login', params: { user: { email: user.email, password: 'password123' } }, as: :json

      post '/api/v1/cable_token', as: :json

      expect(response).to have_http_status(:ok)
      payload = decode_token(response.body)
      expect(payload['sub'].to_s).to eq(user.id.to_s)
      expect(payload).not_to have_key('guest')
      expect(payload['exp']).to be_within(5).of(Time.now.to_i + 60)
    end
  end

  context 'when the visitor is a guest' do
    it 'issues a guest token without a user id' do
      post '/api/v1/cable_token', as: :json

      expect(response).to have_http_status(:ok)
      payload = decode_token(response.body)
      expect(payload['guest']).to eq(true)
      expect(payload).not_to have_key('sub')
      expect(payload['exp']).to be_within(5).of(Time.now.to_i + 60)
    end
  end
end
