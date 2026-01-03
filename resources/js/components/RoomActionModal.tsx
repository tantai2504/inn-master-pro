
import React, { useState } from 'react';
import { Room, Tenant } from '../types';
import { Icon } from './Icons';

type ActionType = 'add-room' | 'edit-room' | 'checkin' | 'checkout' | 'ticket' | null;

interface RoomActionModalProps {
  isOpen: boolean;
  type: ActionType;
  room?: Room | null;
  tenants?: Tenant[]; // Added tenants prop
  onClose: () => void;
  onSubmit: (data: any) => void;
}

export const RoomActionModal: React.FC<RoomActionModalProps> = ({ isOpen, type, room, tenants, onClose, onSubmit }) => {
  const [formData, setFormData] = useState<any>({});
  const [checkInMode, setCheckInMode] = useState<'new' | 'existing'>('new');
  const [zaloLoading, setZaloLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen && type === 'edit-room' && room) {
      setFormData({
        name: room.code || room.name,
        type: room.type,
        price: room.price_month || room.price,
        floor: room.floor,
        status: room.status,
        note: room.note,
        electricity_price: room.electricity_price,
        water_price: room.water_price,
        current_electricity: room.lastReading?.electricity || 0,
        current_water: room.lastReading?.water || 0,
      });
    } else if (isOpen && type === 'add-room') {
      setFormData({
        price: 1000000,
        electricity_price: 3500,
        water_price: 15000,
        type: 'Studio',
        floor: 1,
        status: 'vacant'
      });
    }
  }, [isOpen, type, room]);

  if (!isOpen || !type) return null;
  const handleSubmit = () => {
    // Basic validation for check-in
    if (type === 'checkin') {
      if (checkInMode === 'new') {
        if (!formData.tenantName || !formData.phone) {
          alert('Vui lòng nhập tên và số điện thoại khách thuê!');
          return;
        }
      } else {
        if (!formData.tenant_id) {
          alert('Vui lòng chọn khách thuê!');
          return;
        }
      }
    }
    onSubmit({ ...formData, chatInMode: checkInMode });
    onClose();
  };

  const handleChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }));
  };

  const formatNumber = (num: number | undefined) => {
    if (!num) return '';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const handleNumberChange = (key: string, value: string) => {
    const rawValue = parseInt(value.replace(/\D/g, ''));
    handleChange(key, isNaN(rawValue) ? 0 : rawValue);
  };

  const renderContent = () => {
    switch (type) {
      case 'add-room':
      case 'edit-room':
        return (
          <div className="h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tên phòng <span className="text-rose-500">*</span></label>
                <input
                  autoFocus
                  type="text"
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  placeholder="VD: A-401"
                  value={formData.name || ''}
                  onChange={(e) => handleChange('name', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Loại phòng</label>
                <select
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  value={formData.type || 'Studio'}
                  onChange={(e) => handleChange('type', e.target.value)}
                >
                  <option value="Studio">Studio</option>
                  <option value="1BR">Duplex / 1PN</option>
                  <option value="2BR">2 Phòng ngủ</option>
                  <option value="Penthouse">Penthouse</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Giá thuê <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  placeholder="3.500.000"
                  value={formatNumber(formData.price)}
                  onChange={(e) => handleNumberChange('price', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tầng</label>
                <input
                  type="number"
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  placeholder="1"
                  value={formData.floor || ''}
                  onChange={(e) => handleChange('floor', parseInt(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Trạng thái phòng</label>
              <div className="grid grid-cols-2 gap-2">
                {['vacant', 'occupied', 'maintenance', 'reserved'].map(s => (
                  <button
                    key={s}
                    onClick={() => handleChange('status', s)}
                    className={`py-3 rounded-lg text-xs font-bold uppercase border ${formData.status === s ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}
                  >
                    {s === 'vacant' ? 'Trống' : s === 'occupied' ? 'Đang ở' : s === 'maintenance' ? 'Đang sửa' : 'Đã cọc'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 mb-4 bg-slate-50 p-4 rounded-2xl">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2 block">Cấu hình Chỉ số & Đơn giá</label>
                <div className="grid grid-cols-2 gap-4">
                  {/* Electricity */}
                  <div className="space-y-3 p-3 bg-white rounded-xl border border-slate-100">
                    <div className="flex items-center space-x-2">
                      <div className="p-1 bg-amber-100 text-amber-600 rounded"><Icon name="Zap" className="w-3 h-3" /></div>
                      <span className="text-[9px] font-black uppercase text-slate-500">Điện (kWh)</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex flex-col">
                        <span className="text-[8px] font-bold text-slate-400 uppercase">Chỉ số đầu</span>
                        <input
                          type="number"
                          className="w-full p-2 bg-slate-50 rounded-lg font-bold text-slate-800 border-none text-sm"
                          value={formData.current_electricity || 0}
                          onChange={(e) => handleChange('current_electricity', parseFloat(e.target.value))}
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[8px] font-bold text-slate-400 uppercase">Đơn giá</span>
                        <input
                          type="text"
                          className="w-full p-2 bg-slate-50 rounded-lg font-bold text-slate-800 border-none text-sm"
                          value={formatNumber(formData.electricity_price)}
                          onChange={(e) => handleNumberChange('electricity_price', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Water */}
                  <div className="space-y-3 p-3 bg-white rounded-xl border border-slate-100">
                    <div className="flex items-center space-x-2">
                      <div className="p-1 bg-blue-100 text-blue-600 rounded"><Icon name="Droplet" className="w-3 h-3" /></div>
                      <span className="text-[9px] font-black uppercase text-slate-500">Nước (m³)</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex flex-col">
                        <span className="text-[8px] font-bold text-slate-400 uppercase">Chỉ số đầu</span>
                        <input
                          type="number"
                          className="w-full p-2 bg-slate-50 rounded-lg font-bold text-slate-800 border-none text-sm"
                          value={formData.current_water || 0}
                          onChange={(e) => handleChange('current_water', parseFloat(e.target.value))}
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[8px] font-bold text-slate-400 uppercase">Đơn giá</span>
                        <input
                          type="text"
                          className="w-full p-2 bg-slate-50 rounded-lg font-bold text-slate-800 border-none text-sm"
                          value={formatNumber(formData.water_price)}
                          onChange={(e) => handleNumberChange('water_price', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Ghi chú / Mô tả / Tiện ích</label>
              <textarea
                rows={4}
                className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ví dụ: Phòng góc, ban công rộng, đã lắp máy lạnh..."
                value={formData.note || ''}
                onChange={(e) => handleChange('note', e.target.value)}
              />
            </div>

            <button onClick={handleSubmit} className="w-full py-4 mt-6 bg-blue-600 text-white font-black rounded-2xl uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">
              {type === 'add-room' ? 'Thêm phòng mới' : 'Lưu thay đổi'}
            </button>
          </div>
        );

      case 'checkin':
        return (
          <div className="space-y-4 pt-2">
            <div className="p-4 bg-blue-50 rounded-2xl mb-2 flex items-center space-x-3">
              <Icon name="Home" className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-[10px] font-black uppercase text-blue-400 tracking-widest">Phòng được chọn</p>
                <p className="text-lg font-black text-blue-800">{room?.name}</p>
              </div>
            </div>

            {/* Check-in Mode Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => { setCheckInMode('new'); handleChange('tenant_id', null); }}
                className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${checkInMode === 'new' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Khách mới
              </button>
              <button
                onClick={() => { setCheckInMode('existing'); handleChange('tenantName', null); }}
                className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${checkInMode === 'existing' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Chọn khách cũ
              </button>
            </div>

            <div className="h-[400px] overflow-y-auto pr-2 space-y-5 custom-scrollbar">
              {checkInMode === 'new' ? (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Họ tên khách <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Nguyễn Văn A"
                      onChange={(e) => handleChange('tenantName', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex justify-between">
                        Số điện thoại <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="tel"
                          className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500 pr-12"
                          placeholder="09xx..."
                          value={formData.phone || ''}
                          onChange={(e) => handleChange('phone', e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!formData.phone) return alert("Nhập số điện thoại trước!");
                            setZaloLoading(true);
                            try {
                              const res = await fetch('/api/v1/zalo/profile', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                                },
                                body: JSON.stringify({ phone: formData.phone })
                              });
                              const result = await res.json();
                              if (result.data?.data?.zalo_name) {
                                handleChange('tenantName', result.data.data.zalo_name);
                                alert(`Tìm thấy Zalo: ${result.data.data.zalo_name}`);
                              } else {
                                alert("Không tìm thấy thông tin Zalo cho số này.");
                              }
                            } catch (e) {
                              alert("Lỗi khi kết nối API Zalo.");
                            } finally {
                              setZaloLoading(false);
                            }
                          }}
                          className={`absolute right-2 top-2 p-2 rounded-lg transition-all ${zaloLoading ? 'bg-slate-100' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                          title="Lấy thông tin từ Zalo"
                        >
                          {zaloLoading ? (
                            <Icon name="RefreshCw" className="w-4 h-4 animate-spin" />
                          ) : (
                            <Icon name="Search" className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tiền cọc</label>
                      <input
                        type="text"
                        className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                        placeholder="3.500.000"
                        value={formatNumber(formData.deposit)}
                        onChange={(e) => handleNumberChange('deposit', e.target.value)}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Chọn khách hàng <span className="text-rose-500">*</span></label>
                  <select
                    className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                    onChange={(e) => handleChange('tenant_id', e.target.value)}
                  >
                    <option value="">-- Chọn khách từ danh sách --</option>
                    {tenants?.map(t => (
                      <option key={t.id} value={t.id}>{t.full_name || t.name} - {t.phone}</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Tiền cọc</label>
                      <input
                        type="text"
                        className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                        placeholder="3.500.000"
                        value={formatNumber(formData.deposit)}
                        onChange={(e) => handleNumberChange('deposit', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Utility Readings */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Chỉ số bàn giao</label>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    className="w-full p-3 bg-white rounded-lg font-bold text-slate-800 border border-slate-200 focus:ring-2 focus:ring-blue-500"
                    placeholder="Số điện"
                    onChange={(e) => handleChange('electricity', parseFloat(e.target.value))}
                  />
                  <input
                    type="number"
                    className="w-full p-3 bg-white rounded-lg font-bold text-slate-800 border border-slate-200 focus:ring-2 focus:ring-blue-500"
                    placeholder="Số nước"
                    onChange={(e) => handleChange('water', parseFloat(e.target.value))}
                  />
                </div>
              </div>

              {/* Contract Duration */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Thời hạn hợp đồng</label>
                <div className="flex space-x-2">
                  {[6, 12].map(m => (
                    <button
                      key={m}
                      onClick={() => handleChange('duration_months', m)}
                      className={`flex-1 py-3 rounded-xl font-black text-xs uppercase transition-all ${formData.duration_months === m ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                    >
                      {m} Tháng
                    </button>
                  ))}
                  <input
                    className="w-1/3 p-3 bg-slate-50 rounded-xl font-bold text-center text-slate-800 text-sm focus:ring-2 focus:ring-blue-500"
                    placeholder="Khác..."
                    type="number"
                    onChange={(e) => handleChange('duration_months', parseInt(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Ngày bắt đầu</label>
                <input
                  type="date"
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  onChange={(e) => handleChange('startDate', e.target.value)}
                />
              </div>

              {/* Contract File */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">File hợp đồng (Link)</label>
                <input
                  type="text"
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://drive.google.com/..."
                  onChange={(e) => handleChange('contract_url', e.target.value)}
                />
              </div>
            </div>

            <button onClick={handleSubmit} className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl uppercase text-xs tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">
              Hoàn tất Check-in
            </button>
          </div>
        );

      case 'checkout':
        // Find active contract for this room
        const activeContract = room?.contracts?.find((c: any) => c.status === 'active');

        return (
          <div className="text-center space-y-6">
            <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto">
              <Icon name="Download" className="w-10 h-10 text-rose-500" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800">Xác nhận trả phòng {room?.code || room?.name}</h3>
              <p className="text-sm text-slate-500 mt-2">Nhập chỉ số cuối để chốt công nợ và hoàn tất trả phòng.</p>
            </div>

            {activeContract ? (
              <div className="bg-blue-50 p-4 rounded-xl text-left">
                <p className="text-[10px] font-black uppercase text-blue-400 tracking-widest mb-1">Hợp đồng hiện tại</p>
                <p className="text-sm font-bold text-blue-900">
                  Khách: {activeContract.tenant?.full_name || activeContract.tenant?.name || 'N/A'}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Từ {activeContract.start_date ? new Date(activeContract.start_date).toLocaleDateString('vi-VN') : 'N/A'}
                </p>
              </div>
            ) : (
              <div className="bg-amber-50 p-4 rounded-xl text-left">
                <p className="text-sm font-bold text-amber-800">⚠️ Không tìm thấy hợp đồng đang hoạt động</p>
              </div>
            )}

            <div className="bg-slate-50 p-6 rounded-2xl space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 text-left">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Điện cuối</label>
                  <input
                    type="number"
                    className="w-full p-3 bg-white rounded-lg font-bold text-slate-800 border border-slate-200"
                    placeholder="0"
                    onChange={(e) => handleChange('electricity_end', parseFloat(e.target.value))}
                  />
                </div>
                <div className="space-y-1 text-left">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Nước cuối</label>
                  <input
                    type="number"
                    className="w-full p-3 bg-white rounded-lg font-bold text-slate-800 border border-slate-200"
                    placeholder="0"
                    onChange={(e) => handleChange('water_end', parseFloat(e.target.value))}
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 my-4"></div>

              <div className="text-left space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-500">Tiền cọc</span>
                  <span className="font-bold text-slate-800">
                    {activeContract?.deposit_amount ? activeContract.deposit_amount.toLocaleString() : '0'}đ
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block text-left">Ngày trả phòng</label>
              <input
                type="date"
                className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-rose-200"
                defaultValue={new Date().toISOString().split('T')[0]}
                onChange={(e) => {
                  handleChange('checkoutDate', e.target.value);
                  // Auto-set contract_id from active contract
                  if (activeContract) {
                    handleChange('contract_id', activeContract.id);
                  }
                }}
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={!activeContract}
              className="w-full py-4 bg-rose-600 text-white font-black rounded-2xl uppercase text-xs tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {activeContract ? 'Xác nhận Check-out' : 'Không có hợp đồng để checkout'}
            </button>
          </div>
        );

      case 'ticket':
        return (
          <>
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 rounded-2xl mb-4 flex items-center space-x-3">
                <Icon name="Wrench" className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-[10px] font-black uppercase text-amber-400 tracking-widest">Báo hỏng tại</p>
                  <p className="text-lg font-black text-amber-800">{room?.name}</p>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Loại sự cố</label>
                <select
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  onChange={(e) => handleChange('issueType', e.target.value)}
                >
                  <option value="electric">Điện / Bóng đèn</option>
                  <option value="water">Nước / Ống nước</option>
                  <option value="ac">Máy lạnh / Đồ gia dụng</option>
                  <option value="other">Khác</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ví dụ: Vòi nước bồn rửa mặt bị rỉ..."
                  onChange={(e) => handleChange('description', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Mức độ ưu tiên</label>
                <div className="flex space-x-2">
                  {['Thấp', 'Vừa', 'Cao'].map((level) => (
                    <button
                      key={level}
                      onClick={() => handleChange('priority', level)}
                      className={`flex-1 py-3 rounded-xl font-bold text-xs uppercase ${formData.priority === level ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button onClick={handleSubmit} className="w-full py-4 mt-6 bg-amber-600 text-white font-black rounded-2xl uppercase text-xs tracking-widest hover:bg-amber-700 transition-all">
              Tạo Ticket
            </button>
          </>
        );

      default: return null;
    }
  };

  const titles: Record<string, string> = {
    'add-room': 'Thêm phòng mới',
    'edit-room': 'Chỉnh sửa phòng',
    'checkin': 'Check-in Khách mới',
    'checkout': 'Check-out & Tất toán',
    'ticket': 'Báo hỏng / Sự cố'
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose}></div>
      <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-300 p-8">
        <div className="flex justify-between items-center mb-8">
          <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">{titles[type]}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <Icon name="Plus" className="rotate-45 w-6 h-6 text-slate-400" />
          </button>
        </div>

        {renderContent()}
      </div>
    </div>
  );
};
