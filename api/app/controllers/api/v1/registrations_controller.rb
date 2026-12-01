module Api
  module V1
    class RegistrationsController < Devise::RegistrationsController
      respond_to :json

      ALLOWED_ROLES = %w[requester technician].freeze

      def create
        role = params.dig(:user, :role)
        if role.present? && !ALLOWED_ROLES.include?(role)
          return render json: { errors: ['Tipo de perfil inválido.'] }, status: :unprocessable_entity
        end

        build_resource(sign_up_params)
        resource.role = role if role.present?

        # BLINDAGEM DE SEGURANÇA:
        # Se o frontend não mandar um role, ou mandar algo inválido, força para 'requester'
        unless resource.role.in?(%w[requester technician manager])
          resource.role = 'requester'
        end

        resource.save
        if resource.persisted?
          render json: {
            message: 'Conta criada com sucesso.',
            user: {
              id: resource.id,
              name: resource.name,
              email: resource.email,
              role: resource.role
            }
          }, status: :created
        else
          render json: { errors: resource.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def sign_up_params
        params.require(:user).permit(:name, :email, :password, :password_confirmation)
      end
    end
  end
end