module Api
  module V1
    class FaqsController < ApplicationController
      before_action :authenticate_user!
      before_action :authorize_staff!, only: [:create, :update, :destroy]
      before_action :set_faq, only: [:update, :destroy]

      def index
        render json: Faq.order(created_at: :desc)
      end

      def create
        faq = Faq.new(faq_params)
        if faq.save
          render json: faq, status: :created
        else
          render json: { errors: faq.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def update
        if @faq.update(faq_params)
          render json: @faq, status: :ok
        else
          render json: { errors: @faq.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def destroy
        if @faq.destroy
          head :no_content
        else
          render json: { errors: @faq.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def set_faq
        @faq = Faq.find(params[:id])
      rescue ActiveRecord::RecordNotFound
        render json: { error: 'Dúvida não encontrada.' }, status: :not_found
      end

      def authorize_staff!
        unless current_user.technician? || current_user.manager?
          render json: { error: 'Acesso negado. Apenas técnicos e gestores podem gerenciar dúvidas.' }, status: :unauthorized
        end
      end

      def faq_params
        params.require(:faq).permit(:question, :answer, :category)
      end
    end
  end
end