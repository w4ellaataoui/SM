import { Alert, Button } from 'antd';
import { ReactElement } from 'react';

export const DisabledWrapper = ({
  children,
  disabled,
  action,
}: {
  children: ReactElement;
  disabled: boolean;
  action?: Function;
}) => {
  return (
    <>
      {disabled ? (
        <div className="disabled-container">
          {children}
          <div className="notice-message">
            <Alert
              showIcon
              action={
                <Button type="link" onClick={() => action?.()}>
                  تحديد
                </Button>
              }
              type="warning"
              message="الرجاء تحديد المستويات و القاعات أولا"
            />
          </div>
        </div>
      ) : (
        children
      )}
    </>
  );
};
