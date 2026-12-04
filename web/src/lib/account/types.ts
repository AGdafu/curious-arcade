/** 当前玩家在 arcade 里需要的账户快照。宿主站接入时由宿主提供同形数据。 */
export interface PlayerAccount {
  id: string;
  name: string;
  /** 账户积分：入场扣、带出/签到/打 AI 成就加，都改这个。账户积分 = 0 才算真正出局。 */
  points: number;
  checkin: CheckinState;
}

export interface CheckinState {
  /** 上次签到的本地日期 YYYY-MM-DD；null = 从未签到。 */
  lastDate: string | null;
  /** 当前连续签到天数。 */
  streak: number;
  /** 累计签到天数（统计用）。 */
  totalDays: number;
}

/**
 * 账户后端 = arcade 与宿主站之间的「拼接缝」。
 * - 独立运行：用 localStorage 实现（localAccountBackend），现在就能跑。
 * - 接入宿主站：宿主在 arcade 挂载前注入自己的实现（window.__ARCADE_ACCOUNT__），
 *   接管积分/签到的读写，即可复用宿主已有的账户体系，arcade 内不必再做登录。
 *
 * 设计成「读 + 写 + 可选订阅」三件套，宿主无论用 REST、postMessage 还是直连内存，
 * 都只要把这三个口实现出来即可，消费侧（Provider/UI）零改动。
 */
export interface AccountBackend {
  /** 读取当前玩家账户。 */
  load(): Promise<PlayerAccount>;
  /** 持久化账户变更（积分/签到状态）。 */
  save(next: PlayerAccount): Promise<void>;
  /** 可选：宿主积分在别处变动时回推给 arcade 实时刷新，返回取消订阅函数。 */
  subscribe?(listener: (next: PlayerAccount) => void): () => void;
}
