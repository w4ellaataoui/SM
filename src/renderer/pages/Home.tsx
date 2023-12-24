import { App, Button, Form, Input, Modal } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect, useState } from 'react';

const Home = () => {
  const [openSchoolModal, setOpenSchoolModal] = useState(false);
  const [form] = useForm();
  const { notification } = App.useApp();
  useEffect(() => {
    if (!window.electron.store.has('SCHOOL_NAME')) setOpenSchoolModal(true);
  }, []);
  const onNameSubmit = (values: any) => {
    window.electron.store.set('SCHOOL_NAME', values.schoolName);
    notification.success({
      message: "Le nom de l'établissement a été enregistrer",
    });
    setOpenSchoolModal(false);
  };
  return (
    <div>
      <h1> {window.electron.store.get('SCHOOL_NAME')} </h1>
      <Modal
        open={openSchoolModal}
        closable={false}
        footer={
          <Button onClick={() => form.submit()} type="primary">
            valider
          </Button>
        }
      >
        <Form form={form} onFinish={onNameSubmit} layout="vertical">
          <Form.Item
            name={'schoolName'}
            label="Nom de l'établissement"
            required
            rules={[
              {
                required: true,
                message: "Veuillez saisir le nom de l'établissement!",
              },
            ]}
          >
            <Input placeholder="saisir le nom" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Home;
