class CategorySerializer
  include JSONAPI::Serializer
  attributes :id, :name, :description, :image_url

  attribute :image_url do |category|
    if category.image.attached?
      Rails.application.routes.url_helpers.rails_storage_proxy_path(category.image, only_path: true)
    end
  end
end
