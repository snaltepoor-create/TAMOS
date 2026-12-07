package app.sfera.messenger.network;
import app.sfera.messenger.NativeLocale;
final class NetworkError extends Exception {
    final String code;final boolean retryable;
    NetworkError(String code){this(code,false);}
    NetworkError(String code,boolean retryable){super(code);this.code=code;this.retryable=retryable;}
    static String message(String code){switch(code){
        case "GROUP_UNVERIFIED":return NativeLocale.text("Независимо сверьте и подтвердите состав P2P-группы.");
        case "GROUP_CHANGED":return NativeLocale.text("Состав группы не подтверждён. Отправка приостановлена до новой проверки.");
        case "SESSION_REQUIRED":return NativeLocale.text("Сначала установите проверенные личные Olm-сессии с участниками.");
        case "CALL_ENDED":return NativeLocale.text("Этот звонок уже завершён.");
        case "SIGNAL_EXPIRED":return NativeLocale.text("Сигнал звонка просрочен или недопустим.");
        case "TURN_UNAVAILABLE":return NativeLocale.text("Разрешённый TURN недоступен или его учётные данные истекли.");
        case "NETWORK_UNAVAILABLE":return NativeLocale.text("Нет подтверждения получателя. Сообщение остаётся в очереди; откройте оба приложения и проверьте узлы.");
        case "STORAGE_EXPIRED":return NativeLocale.text("Срок хранения 7 дней истёк. Отправьте явно заново с новым ID.");
        case "STORAGE_FULL":return NativeLocale.text("Квота узла заполнена. Получение двух копий будет повторено.");
        case "STORAGE_DISK":return NativeLocale.text("Узел не подтвердил запись на диск. Повторим позже.");
        case "STORAGE_PERMISSION":return NativeLocale.text("Получатель ещё не разрешил хранение этой проверенной сессии. Откройте его приложение для настройки узлов.");
        case "STORAGE_RECEIPT":return NativeLocale.text("Подтверждение хранения отклонено: подпись или связь с сообщением неверна.");
        case "STORAGE_UNSUPPORTED":return NativeLocale.text("Узел не поддерживает временное хранение.");
        case "VERIFICATION_REQUIRED":return NativeLocale.text("Сверьте полный отпечаток независимо и введите его.");
        case "PEER_KEY_MISMATCH":return NativeLocale.text("Ключ контакта изменился. Отправка заблокирована; замена устройства на Android пока не поддерживается.");
        case "UNVERIFIED_PEER":return NativeLocale.text("Обменяйтесь приглашениями и подтвердите отпечатки обоих устройств.");
        case "INVITATION_EXPIRED":return NativeLocale.text("Приглашение просрочено. Попросите новое.");
        case "ACCOUNT_MISMATCH":return NativeLocale.text("Экспериментальный профиль закреплён за другим аккаунтом.");
        case "STRICT_MODE":return NativeLocale.text("Центральная сеть отключена. Проверка привязки отменена; прежние ключи сохранены.");
        case "CENTRAL_UNAVAILABLE":return NativeLocale.text("Не удалось проверить аккаунт через центральный сервер. Прежняя привязка и ключи сохранены.");
        case "MODE_WAIT":return NativeLocale.text("P2P выключен. Задание сохранено; включите Automatic или Decentralized.");
        case "SECURE_STORAGE_LOCKED":return NativeLocale.text("Защищённое P2P-хранилище недоступно. Ключи не заменены; открытого fallback нет.");
        case "UNSUPPORTED":return NativeLocale.text("Эксперимент выключен или эта функция не поддерживается.");
        case "BUSY":return NativeLocale.text("Операция уже выполняется. Повторите позже.");
        default:return NativeLocale.text("Экспериментальная операция отклонена: ")+code;
    }}
}
