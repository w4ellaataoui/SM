import { Button, Flex, InputNumber, Typography } from 'antd';
import { useEffect, useState } from 'react';

export const Surveillance = () => {
  const [backupPercentage, setBackupPercentage] = useState<number | null>(40);
  const handleBackupPercentageChange = () => {
    if (backupPercentage) {
      setBackupPercentage(backupPercentage);
      window.electron.ipcRenderer.sendMessage('generate-backups', {
        backupPercentage: backupPercentage,
      });
    }
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('generated-backups', (res: any) => {
      console.log(res);
    });
  }, []);
  return (
    <div className="surveillance-wrapper">
      <Flex>
        <Flex align="center" gap={10}>
          <Typography.Text>نسبة الإحتياط:</Typography.Text>
          <InputNumber
            value={backupPercentage}
            onChange={(val) => setBackupPercentage(val)}
            min={10}
            max={80}
            precision={0}
            suffix="%"
          />
          <Button onClick={() => handleBackupPercentageChange()} type="primary">
            ok
          </Button>
        </Flex>
      </Flex>
    </div>
  );
};
