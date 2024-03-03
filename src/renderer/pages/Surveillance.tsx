import { Flex, InputNumber, Typography } from 'antd';
import { useEffect, useState } from 'react';

export const Surveillance = () => {
  const [backupPercentage, setBackupPercentage] = useState<number>();
  const handleBackupPercentageChange = (value: number | null) => {
    if (value) {
      setBackupPercentage(value);
      window.electron.ipcRenderer.sendMessage('generate-backups', {
        backupPercentage: value,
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
            onChange={handleBackupPercentageChange}
            min={10}
            max={80}
            precision={0}
            suffix="%"
          />
        </Flex>
      </Flex>
    </div>
  );
};
