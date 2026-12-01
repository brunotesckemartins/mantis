# api/app/controllers/api/v1/tickets_controller.rb
module Api
  module V1
    class TicketsController < ApplicationController
      before_action :authenticate_user!

      def index
        if current_user.requester?
          @tickets = current_user.requested_tickets
        elsif current_user.technician?
          @tickets = Ticket.where(status: 'aberto')
                           .or(Ticket.where(technician_id: current_user.id))
                           .or(Ticket.where(requester_id: current_user.id))
        else
          @tickets = Ticket.all
        end

        @tickets = @tickets.where(status: params[:status]) if params[:status].present?
        @tickets = @tickets.where(priority: params[:priority]) if params[:priority].present?
        
        if params[:search].present?
          search_term = "%#{params[:search]}%"
          @tickets = @tickets.where("title ILIKE :search OR description ILIKE :search", search: search_term)
        end

        @tickets = @tickets.order(created_at: :desc).includes(:category, :requester, :technician, ticket_events: :user, photos_attachments: :blob)

        render json: @tickets.map { |t| ticket_json(t) }
      end

      def show
        @ticket = Ticket.includes(:category, :requester, :technician, ticket_events: :user, photos_attachments: :blob).find(params[:id])
        unless can_access_ticket?(@ticket)
          return render json: { error: 'Acesso negado.' }, status: :forbidden
        end

        render json: ticket_json(@ticket), status: :ok
      end

      def create
        @ticket = current_user.requested_tickets.new(ticket_params)
        if @ticket.category && !@ticket.category.active
          return render json: { errors: ['Categoria selecionada está inativa.'] }, status: :unprocessable_entity
        end

        if @ticket.save
          @ticket.ticket_events.create!(user: current_user, content: "Chamado aberto.")
          
          PushNotificationService.send_notification(current_user, "Chamado Aberto", "Seu chamado #{@ticket.code} foi registrado.")
          render json: ticket_json(@ticket), status: :created
        else
          render json: { errors: @ticket.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def assume
        @ticket = Ticket.find(params[:id])
        if current_user.technician? && @ticket.status == 'aberto'
          if @ticket.update(technician_id: current_user.id, status: 'em_atendimento')
            @ticket.ticket_events.create!(user: current_user, content: "Técnico #{current_user.name} assumiu o chamado.")
            
            PushNotificationService.send_notification(@ticket.requester, "Chamado Assumido", "Seu chamado foi assumido pelo técnico #{current_user.name}.")
            render json: ticket_json(@ticket), status: :ok
          else
            render json: { errors: @ticket.errors.full_messages }, status: :unprocessable_entity
          end
        else
          render json: { error: 'Não é possível assumir este chamado.' }, status: :unprocessable_entity
        end
      end

      # NOVA FUNÇÃO: Des-assumir chamado
      def unassume
        @ticket = Ticket.find(params[:id])
        # Apenas o técnico que assumiu pode des-assumir enquanto estiver em atendimento
        if current_user.technician? && @ticket.technician_id == current_user.id && @ticket.status == 'em_atendimento'
          if @ticket.update(technician_id: nil, status: 'aberto')
            @ticket.ticket_events.create!(user: current_user, content: "Técnico #{current_user.name} deixou o chamado e ele voltou para a fila.")
            
            render json: ticket_json(@ticket), status: :ok
          else
            render json: { errors: @ticket.errors.full_messages }, status: :unprocessable_entity
          end
        else
          render json: { error: 'Ação não permitida ou chamado não está em atendimento com você.' }, status: :forbidden
        end
      end

      def update_status
        @ticket = Ticket.find(params[:id])
        if current_user.technician? && @ticket.technician_id == current_user.id
          old_status = @ticket.status
          new_status = params[:status]

          if new_status == 'resolvido' && params[:solution].blank?
            return render json: { error: 'Informe a solução para resolver o chamado.' }, status: :unprocessable_entity
          end

          update_attrs = {
            status: new_status,
            solution: new_status == 'resolvido' ? params[:solution] : nil,
            resolved_at: new_status == 'resolvido' ? Time.current : nil
          }
          
          if @ticket.update(update_attrs)
            @ticket.ticket_events.create!(user: current_user, content: "Status alterado de '#{old_status}' para '#{@ticket.status}'.")
            
            if @ticket.status == 'resolvido'
              PushNotificationService.send_notification(@ticket.requester, "Chamado Resolvido", "Seu chamado foi resolvido. Confira a solução no app!")
            end
            TicketMailer.status_changed(@ticket, old_status, @ticket.status).deliver_later
            
            render json: ticket_json(@ticket), status: :ok
          else
            render json: { errors: @ticket.errors.full_messages }, status: :unprocessable_entity
          end
        else
          render json: { error: 'Ação não permitida.' }, status: :forbidden
        end
      end

      def assign
        @ticket = Ticket.find(params[:id])
        if current_user.manager?
          if @ticket.status == 'resolvido'
            return render json: { error: 'Não é possível atribuir um chamado já resolvido.' }, status: :unprocessable_entity
          end

          tech = User.find_by(id: params[:technician_id], role: 'technician')
          unless tech
            return render json: { error: 'Técnico inválido.' }, status: :unprocessable_entity
          end

          if @ticket.update(technician_id: tech.id, status: 'em_atendimento')
            @ticket.ticket_events.create!(user: current_user, content: "Gestor atribuiu o chamado ao técnico #{tech.name}.")
            
            PushNotificationService.send_notification(tech, "Novo Chamado Atribuído", "Você foi designado para o chamado #{@ticket.code}.")
            render json: ticket_json(@ticket), status: :ok
          else
            render json: { errors: @ticket.errors.full_messages }, status: :unprocessable_entity
          end
        else
          render json: { error: 'Apenas gestores podem atribuir chamados.' }, status: :forbidden
        end
      end

      def reopen
        @ticket = Ticket.find(params[:id])
        if current_user == @ticket.requester && @ticket.status == 'resolvido'
          if @ticket.update(status: 'aberto', solution: nil, resolved_at: nil, technician_id: nil)
            @ticket.ticket_events.create!(user: current_user, content: "Chamado reaberto pelo solicitante.")
            
            render json: ticket_json(@ticket), status: :ok
          else
            render json: { errors: @ticket.errors.full_messages }, status: :unprocessable_entity
          end
        else
          render json: { error: 'Não é possível reabrir este chamado.' }, status: :unprocessable_entity
        end
      end

      def add_comment
        @ticket = Ticket.find(params[:id])
        unless can_access_ticket?(@ticket)
          return render json: { error: 'Acesso negado.' }, status: :forbidden
        end

        @event = @ticket.ticket_events.new(user: current_user, content: params[:content])
        if @event.save
          if current_user == @ticket.requester && @ticket.technician
            PushNotificationService.send_notification(@ticket.technician, "Novo Comentário", "O solicitante comentou no chamado #{@ticket.code}.")
          elsif current_user == @ticket.technician
            PushNotificationService.send_notification(@ticket.requester, "Novo Comentário", "O técnico comentou no chamado #{@ticket.code}.")
          end
          render json: @event, status: :created
        else
          render json: { errors: @event.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def can_access_ticket?(ticket)
        return true if current_user.manager?
        return true if ticket.requester_id == current_user.id
        return true if current_user.technician? && (ticket.status == 'aberto' || ticket.technician_id == current_user.id)

        false
      end

      def ticket_params
        # Adicionado o :location aqui
        params.require(:ticket).permit(:title, :description, :priority, :category_id, :location, photos: [])
      end

      def ticket_json(ticket)
        requester_data = ticket.requester.as_json(only: [:id, :name, :email, :role, :identification]).merge(
          sector_name: ticket.requester.sector&.name,
          avatar_url: ticket.requester.avatar.attached? ? Rails.application.routes.url_helpers.rails_blob_path(ticket.requester.avatar, only_path: true) : nil
        )

        technician_data = ticket.technician&.as_json(only: [:id, :name, :email, :role, :identification])
        if technician_data && ticket.technician.avatar.attached?
          technician_data[:avatar_url] = Rails.application.routes.url_helpers.rails_blob_path(ticket.technician.avatar, only_path: true)
        end

        photo_urls = ticket.photos.map do |photo|
          Rails.application.routes.url_helpers.rails_blob_path(photo, only_path: true)
        end

        ticket.as_json(include: [{ ticket_events: { include: :user } }, :category]).merge(
          requester: requester_data,
          technician: technician_data,
          photo_urls: photo_urls
        )
      end
    end
  end
end