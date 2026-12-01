class Ticket < ApplicationRecord
  belongs_to :requester, class_name: 'User'
  belongs_to :technician, class_name: 'User', optional: true
  belongs_to :category
  
  has_many :ticket_events, -> { order(created_at: :asc) }, dependent: :destroy
  has_many_attached :photos # <-- Anexos Múltiplos
  
  validates :title, :description, :priority, presence: true
  validates :status, inclusion: { in: %w[aberto em_atendimento resolvido] }
  validates :priority, inclusion: { in: %w[baixa media alta critica] }
  
  before_create :generate_code

  private

  def generate_code
    loop do
      self.code = "MANTIS-#{Time.current.year}-#{SecureRandom.hex(2).upcase}"
      break unless Ticket.exists?(code: self.code)
    end
  end
end