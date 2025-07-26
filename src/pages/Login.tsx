import React, { useState } from 'react';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

const Login = () => {
  const [currentAuthView, setCurrentAuthView] = useState<'sign_in' | 'sign_up' | 'forgotten_password'>('sign_in');

  const localization = {
    variables: {
      sign_in: {
        email_label: 'Ваш Email',
        password_label: 'Ваш Пароль',
        email_input_placeholder: 'Ваш Email',
        password_input_placeholder: 'Ваш Пароль',
        button_label: 'Войти',
        social_provider_text: 'Войти с помощью {{provider}}',
        link_text: '', // Скрываем внутреннюю ссылку "Нет аккаунта? Зарегистрироваться"
      },
      sign_up: {
        email_label: 'Ваш Email',
        password_label: 'Создайте Пароль',
        email_input_placeholder: 'Ваш Email',
        password_input_placeholder: 'Ваш Пароль',
        button_label: 'Зарегистрироваться',
        social_provider_text: 'Зарегистрироваться с помощью {{provider}}',
        link_text: '', // Скрываем внутреннюю ссылку "Уже есть аккаунт? Войти"
      },
      forgotten_password: {
        email_label: 'Ваш Email',
        password_label: 'Ваш Пароль',
        email_input_placeholder: 'Ваш Email',
        button_label: 'Отправить инструкции по сбросу',
        link_text: '', // Скрываем внутреннюю ссылку "Забыли пароль?"
      },
      update_password: {
        password_label: 'Новый Пароль',
        password_input_placeholder: 'Ваш новый пароль',
        button_label: 'Обновить пароль',
      },
      magic_link: {
        email_input_placeholder: 'Ваш Email',
        button_label: 'Отправить ссылку для входа',
        link_text: '',
      },
      verify_otp: {
        email_input_placeholder: 'Ваш Email',
        phone_input_placeholder: 'Ваш номер телефона',
        token_input_placeholder: 'Код подтверждения',
        button_label: 'Подтвердить',
        link_text: '',
      },
    },
    messages: {
      sign_in_text: 'Вход',
      sign_up_text: 'Регистрация',
      forgot_password_text: 'Забыли пароль?',
      update_password_text: 'Обновить пароль',
      link_text: '',
      no_account_text: '',
      social_continue_with: 'Продолжить с {{provider}}',
      email_otp_text: 'Войти с помощью одноразового кода',
      phone_otp_text: 'Войти с помощью одноразового кода по телефону',
      email_link_text: 'Войти с помощью ссылки',
      confirmation_text: 'Проверьте свою электронную почту для подтверждения',
      recovery_text: 'Проверьте свою электронную почту для сброса пароля',
      email_otp_error: 'Неверный или просроченный код OTP',
      phone_otp_error: 'Неверный или просроченный код OTP',
      email_link_error: 'Неверная или просроченная ссылка',
      email_otp_success: 'Код OTP отправлен на ваш Email',
      phone_otp_success: 'Код OTP отправлен на ваш телефон',
      email_link_success: 'Ссылка для входа отправлена на ваш Email',
    },
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h1 className="text-4xl font-reznovich text-center text-gray-900 dark:text-white mb-4">
          Провиант
        </h1>
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">
          {currentAuthView === 'sign_in' ? 'Вход' : currentAuthView === 'sign_up' ? 'Регистрация' : 'Восстановление пароля'}
        </h2>

        <div className="flex justify-center gap-4 mb-4">
          <Button
            onClick={() => setCurrentAuthView('sign_in')}
            variant={currentAuthView === 'sign_in' ? 'default' : 'outline'}
            className="w-1/2"
          >
            Вход
          </Button>
          <Button
            onClick={() => setCurrentAuthView('sign_up')}
            variant={currentAuthView === 'sign_up' ? 'default' : 'outline'}
            className="w-1/2"
          >
            Регистрация
          </Button>
        </div>

        <Auth
          supabaseClient={supabase}
          providers={[]}
          appearance={{
            theme: ThemeSupa,
            variables: {
              default: {
                colors: {
                  brand: 'hsl(var(--primary))',
                  brandAccent: 'hsl(var(--primary-foreground))',
                },
              },
            },
          }}
          theme="light"
          localization={localization}
          view={currentAuthView} // Управляем отображаемой формой извне
        />
        {currentAuthView !== 'forgotten_password' && (
          <Button
            variant="link"
            onClick={() => setCurrentAuthView('forgotten_password')}
            className="w-full text-center text-sm text-blue-600 dark:text-blue-400"
          >
            Забыли пароль?
          </Button>
        )}
        {currentAuthView === 'forgotten_password' && (
          <Button
            variant="link"
            onClick={() => setCurrentAuthView('sign_in')}
            className="w-full text-center text-sm text-blue-600 dark:text-blue-400"
          >
            Вернуться ко входу
          </Button>
        )}
      </div>
    </div>
  );
};

export default Login;