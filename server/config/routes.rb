Rails.application.routes.draw do
  get "favicon.ico", to: proc { [ 204, {}, [] ] }
  devise_for :admin_users, ActiveAdmin::Devise.config
  get "up" => "rails/health#show", as: :rails_health_check

  # Collect CSP violation reports sent by the browser (see security_headers.rb).
  post "csp-report", to: "csp_reports#create"

  ActiveAdmin.routes(self)

  storefront = ->(_env) do
    file = Rails.public_path.join("storefront", "index.html")
    if file.file?
      [ 200, { "Content-Type" => "text/html; charset=utf-8" }, [ file.read ] ]
    else
      [ 503, { "Content-Type" => "text/plain" }, [ "Storefront assets are not installed" ] ]
    end
  end
  if Rails.env.development?
    root to: redirect("http://localhost:5173/")
  else
    root to: storefront
  end

  # Rails adds Active Storage routes after the application's routes. Keep the
  # blob endpoints ahead of the SPA catch-all below so image requests are not
  # answered with the storefront's fallback 404.
  get "/rails/active_storage/blobs/redirect/:signed_id/*filename",
      to: "active_storage/blobs/redirect#show"
  get "/rails/active_storage/blobs/proxy/:signed_id/*filename",
      to: "active_storage/blobs/proxy#show"
  get "/rails/active_storage/representations/redirect/:signed_blob_id/:variation_key/*filename",
      to: "active_storage/representations/redirect#show"
  get "/rails/active_storage/representations/proxy/:signed_blob_id/:variation_key/*filename",
      to: "active_storage/representations/proxy#show"
  get "/rails/active_storage/disk/:encoded_key/*filename",
      to: "active_storage/disk#show"

  namespace :api do
    namespace :v1 do
      devise_for :users,
                 path: "",
                 path_names: {
                   sign_in: "login",
                   sign_out: "logout",
                   registration: "signup"
                 },
                 controllers: {
                   sessions: "api/v1/users/sessions",
                   registrations: "api/v1/users/registrations"
                 }

      get "current_user", to: "users#show_current"
      patch "current_user", to: "users#update"
      put   "current_user", to: "users#update"

      # Short-lived single-use token for ActionCable WebSocket auth.
      post "cable_token", to: "cable_tokens#create"

      resources :categories do
        resources :products, only: [ :index ]
      end

      resources :products

      resources :cart_items do
        collection do
          delete "clear"
        end
      end

      post "checkout", to: "checkouts#create"
      get "orders/reference/:reference", to: "orders#show_by_reference"

      resources :orders, only: [ :index, :show, :create, :update ] do
        member do
          get "pay", to: "payments#create_preference"
        end
      end

      post "webhooks/wompi", to: "webhooks#wompi"

      get "health", to: "health#show"
    end
  end

  # Serve React Router URLs while leaving backend and infrastructure paths to
  # their own routes. This lets a single Rails process host the storefront.
  get "*path", to: proc { |env|
    request = ActionDispatch::Request.new(env)
    if request.path.start_with?("/api/", "/admin", "/cable", "/up", "/rails/", "/assets/", "/storefront/")
      [ 404, { "Content-Type" => "text/plain" }, [ "Not Found" ] ]
    else
      storefront.call(env)
    end
  }
end
