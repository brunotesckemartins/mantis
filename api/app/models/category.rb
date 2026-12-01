class Category < ApplicationRecord
  has_many :tickets
  attribute :active, :boolean, default: true
  validates :name, presence: true, uniqueness: { case_sensitive: false }
end