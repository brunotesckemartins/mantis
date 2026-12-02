class TicketMailer < ApplicationMailer
  default from: ENV.fetch('GMAIL_USERNAME', 'nao-responda@mantis.ufsc.br')

  STATUS_LABELS = {
    'aberto' => 'Aberto',
    'em_atendimento' => 'Em Atendimento',
    'resolvido' => 'Resolvido'
  }.freeze

  PRIORITY_LABELS = {
    'baixa' => 'Baixa',
    'media' => 'Média',
    'alta' => 'Alta',
    'urgente' => 'Urgente'
  }.freeze

  def status_changed(ticket, old_status, new_status)
    @ticket = ticket
    @old_status = old_status
    @new_status = new_status
    @old_status_label = STATUS_LABELS[old_status] || old_status.to_s.humanize
    @new_status_label = STATUS_LABELS[new_status] || new_status.to_s.humanize
    @priority_label = PRIORITY_LABELS[@ticket.priority] || @ticket.priority.to_s.humanize
    @is_resolved = (@new_status == 'resolvido')

    subject = if @is_resolved
                "[Mantis] Chamado #{@ticket.code} Resolvido: #{@ticket.title}"
              else
                "[Mantis] Atualização no chamado #{@ticket.code} (#{@new_status_label})"
              end

    mail(
      to: @ticket.requester.email,
      subject: subject
    )
  end
end