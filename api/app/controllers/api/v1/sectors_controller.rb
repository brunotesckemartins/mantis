module Api
  module V1
    class SectorsController < ApplicationController
      before_action :authenticate_user!
      before_action :authorize_staff!, only: [:create, :update, :destroy]
      before_action :set_sector, only: [:update, :destroy]

      def index
        render json: Sector.order(:name)
      end

      def create
        sector = Sector.new(sector_params)
        if sector.save
          render json: sector, status: :created
        else
          render json: { errors: sector.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def update
        if @sector.update(sector_params)
          render json: @sector, status: :ok
        else
          render json: { errors: @sector.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def destroy
        if @sector.destroy
          head :no_content
        else
          render json: { errors: @sector.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def set_sector
        @sector = Sector.find(params[:id])
      rescue ActiveRecord::RecordNotFound
        render json: { error: 'Setor não encontrado.' }, status: :not_found
      end

      def authorize_staff!
        unless current_user.technician? || current_user.manager?
          render json: { error: 'Acesso negado. Apenas técnicos e gestores podem gerenciar setores.' }, status: :unauthorized
        end
      end

      def sector_params
        params.require(:sector).permit(:name, :building, :description)
      end
    end
  end
end