import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { ToolCard, CopyButton, inputCls } from '../components/ToolLayout'

interface RegionItem {
  code: string
  province: string
  city: string
  abbr: string
  areaCode: string
  zipCode: string
}

const REGION_DATA: RegionItem[] = [
  { code: '110000', province: '北京市', city: '北京市', abbr: '京', areaCode: '010', zipCode: '100000' },
  { code: '120000', province: '天津市', city: '天津市', abbr: '津', areaCode: '022', zipCode: '300000' },
  { code: '310000', province: '上海市', city: '上海市', abbr: '沪', areaCode: '021', zipCode: '200000' },
  { code: '500000', province: '重庆市', city: '重庆市', abbr: '渝', areaCode: '023', zipCode: '400000' },

  { code: '130100', province: '河北省', city: '石家庄市', abbr: '冀', areaCode: '0311', zipCode: '050000' },
  { code: '130200', province: '河北省', city: '唐山市', abbr: '冀', areaCode: '0315', zipCode: '063000' },
  { code: '130600', province: '河北省', city: '保定市', abbr: '冀', areaCode: '0312', zipCode: '071000' },
  { code: '140100', province: '山西省', city: '太原市', abbr: '晋', areaCode: '0351', zipCode: '030000' },
  { code: '150100', province: '内蒙古自治区', city: '呼和浩特市', abbr: '蒙', areaCode: '0471', zipCode: '010000' },
  { code: '150200', province: '内蒙古自治区', city: '包头市', abbr: '蒙', areaCode: '0472', zipCode: '014000' },

  { code: '210100', province: '辽宁省', city: '沈阳市', abbr: '辽', areaCode: '024', zipCode: '110000' },
  { code: '210200', province: '辽宁省', city: '大连市', abbr: '辽', areaCode: '0411', zipCode: '116000' },
  { code: '220100', province: '吉林省', city: '长春市', abbr: '吉', areaCode: '0431', zipCode: '130000' },
  { code: '230100', province: '黑龙江省', city: '哈尔滨市', abbr: '黑', areaCode: '0451', zipCode: '150000' },

  { code: '320100', province: '江苏省', city: '南京市', abbr: '苏', areaCode: '025', zipCode: '210000' },
  { code: '320200', province: '江苏省', city: '无锡市', abbr: '苏', areaCode: '0510', zipCode: '214000' },
  { code: '320400', province: '江苏省', city: '常州市', abbr: '苏', areaCode: '0519', zipCode: '213000' },
  { code: '320500', province: '江苏省', city: '苏州市', abbr: '苏', areaCode: '0512', zipCode: '215000' },
  { code: '320600', province: '江苏省', city: '南通市', abbr: '苏', areaCode: '0513', zipCode: '226000' },

  { code: '330100', province: '浙江省', city: '杭州市', abbr: '浙', areaCode: '0571', zipCode: '310000' },
  { code: '330200', province: '浙江省', city: '宁波市', abbr: '浙', areaCode: '0574', zipCode: '315000' },
  { code: '330300', province: '浙江省', city: '温州市', abbr: '浙', areaCode: '0577', zipCode: '325000' },
  { code: '330400', province: '浙江省', city: '嘉兴市', abbr: '浙', areaCode: '0573', zipCode: '314000' },
  { code: '330600', province: '浙江省', city: '绍兴市', abbr: '浙', areaCode: '0575', zipCode: '312000' },

  { code: '340100', province: '安徽省', city: '合肥市', abbr: '皖', areaCode: '0551', zipCode: '230000' },
  { code: '340200', province: '安徽省', city: '芜湖市', abbr: '皖', areaCode: '0553', zipCode: '241000' },
  { code: '350100', province: '福建省', city: '福州市', abbr: '闽', areaCode: '0591', zipCode: '350000' },
  { code: '350200', province: '福建省', city: '厦门市', abbr: '闽', areaCode: '0592', zipCode: '361000' },
  { code: '350500', province: '福建省', city: '泉州市', abbr: '闽', areaCode: '0595', zipCode: '362000' },
  { code: '360100', province: '江西省', city: '南昌市', abbr: '赣', areaCode: '0791', zipCode: '330000' },

  { code: '370100', province: '山东省', city: '济南市', abbr: '鲁', areaCode: '0531', zipCode: '250000' },
  { code: '370200', province: '山东省', city: '青岛市', abbr: '鲁', areaCode: '0532', zipCode: '266000' },
  { code: '370600', province: '山东省', city: '烟台市', abbr: '鲁', areaCode: '0535', zipCode: '264000' },
  { code: '370700', province: '山东省', city: '潍坊市', abbr: '鲁', areaCode: '0536', zipCode: '261000' },

  { code: '410100', province: '河南省', city: '郑州市', abbr: '豫', areaCode: '0371', zipCode: '450000' },
  { code: '410300', province: '河南省', city: '洛阳市', abbr: '豫', areaCode: '0379', zipCode: '471000' },
  { code: '420100', province: '湖北省', city: '武汉市', abbr: '鄂', areaCode: '027', zipCode: '430000' },
  { code: '420500', province: '湖北省', city: '宜昌市', abbr: '鄂', areaCode: '0717', zipCode: '443000' },
  { code: '430100', province: '湖南省', city: '长沙市', abbr: '湘', areaCode: '0731', zipCode: '410000' },

  { code: '440100', province: '广东省', city: '广州市', abbr: '粤', areaCode: '020', zipCode: '510000' },
  { code: '440300', province: '广东省', city: '深圳市', abbr: '粤', areaCode: '0755', zipCode: '518000' },
  { code: '440400', province: '广东省', city: '珠海市', abbr: '粤', areaCode: '0756', zipCode: '519000' },
  { code: '440600', province: '广东省', city: '佛山市', abbr: '粤', areaCode: '0757', zipCode: '528000' },
  { code: '441900', province: '广东省', city: '东莞市', abbr: '粤', areaCode: '0769', zipCode: '523000' },
  { code: '442000', province: '广东省', city: '中山市', abbr: '粤', areaCode: '0760', zipCode: '528400' },

  { code: '450100', province: '广西壮族自治区', city: '南宁市', abbr: '桂', areaCode: '0771', zipCode: '530000' },
  { code: '450300', province: '广西壮族自治区', city: '桂林市', abbr: '桂', areaCode: '0773', zipCode: '541000' },
  { code: '460100', province: '海南省', city: '海口市', abbr: '琼', areaCode: '0898', zipCode: '570100' },
  { code: '460200', province: '海南省', city: '三亚市', abbr: '琼', areaCode: '0898', zipCode: '572000' },

  { code: '510100', province: '四川省', city: '成都市', abbr: '川', areaCode: '028', zipCode: '610000' },
  { code: '510700', province: '四川省', city: '绵阳市', abbr: '川', areaCode: '0816', zipCode: '621000' },
  { code: '520100', province: '贵州省', city: '贵阳市', abbr: '贵', areaCode: '0851', zipCode: '550000' },
  { code: '530100', province: '云南省', city: '昆明市', abbr: '云', areaCode: '0871', zipCode: '650000' },
  { code: '540100', province: '西藏自治区', city: '拉萨市', abbr: '藏', areaCode: '0891', zipCode: '850000' },

  { code: '610100', province: '陕西省', city: '西安市', abbr: '陕', areaCode: '029', zipCode: '710000' },
  { code: '620100', province: '甘肃省', city: '兰州市', abbr: '甘', areaCode: '0931', zipCode: '730000' },
  { code: '630100', province: '青海省', city: '西宁市', abbr: '青', areaCode: '0971', zipCode: '810000' },
  { code: '640100', province: '宁夏回族自治区', city: '银川市', abbr: '宁', areaCode: '0951', zipCode: '750000' },
  { code: '650100', province: '新疆维吾尔自治区', city: '乌鲁木齐市', abbr: '新', areaCode: '0991', zipCode: '830000' },

  { code: '810000', province: '香港特别行政区', city: '香港', abbr: '港', areaCode: '+852', zipCode: '999077' },
  { code: '820000', province: '澳门特别行政区', city: '澳门', abbr: '澳', areaCode: '+853', zipCode: '999078' },
  { code: '710000', province: '台湾省', city: '台北市', abbr: '台', areaCode: '+886', zipCode: '100' },
]

export function RegionCodeTool() {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return REGION_DATA
    return REGION_DATA.filter(
      (item) =>
        item.city.toLowerCase().includes(q) ||
        item.province.toLowerCase().includes(q) ||
        item.abbr.includes(q) ||
        item.code.includes(q) ||
        item.areaCode.includes(q) ||
        item.zipCode.includes(q)
    )
  }, [query])

  return (
    <ToolCard
      title="行政编码 / 区号查询"
      description="离线查询中国省市行政区划代码、电话区号、邮政编码及省级简称"
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入城市、省份、简称、行政代码(如 440300)或区号(如 0755)..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          共 {filtered.length} 条记录
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/70">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-neutral-500 dark:bg-slate-800/60 dark:text-neutral-400">
            <tr>
              <th className="px-3 py-2.5 font-medium">省份</th>
              <th className="px-3 py-2.5 font-medium">城市</th>
              <th className="px-3 py-2.5 font-medium">简称</th>
              <th className="px-3 py-2.5 font-medium">行政区划代码</th>
              <th className="px-3 py-2.5 font-medium">电话区号</th>
              <th className="px-3 py-2.5 font-medium">邮政编码</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700/60">
            {filtered.map((item) => (
              <tr key={item.code} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-3 py-2 text-neutral-600 dark:text-neutral-300">{item.province}</td>
                <td className="px-3 py-2 font-medium">{item.city}</td>
                <td className="px-3 py-2 text-neutral-500 dark:text-neutral-400">{item.abbr}</td>
                <td className="px-3 py-2 font-mono">
                  <div className="flex items-center gap-1.5">
                    <span>{item.code}</span>
                    <CopyButton text={item.code} />
                  </div>
                </td>
                <td className="px-3 py-2 font-mono">
                  <div className="flex items-center gap-1.5">
                    <span>{item.areaCode}</span>
                    <CopyButton text={item.areaCode} />
                  </div>
                </td>
                <td className="px-3 py-2 font-mono">
                  <div className="flex items-center gap-1.5">
                    <span>{item.zipCode}</span>
                    <CopyButton text={item.zipCode} />
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-sm text-neutral-400">
                  未找到匹配的行政区划或区号信息
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </ToolCard>
  )
}
